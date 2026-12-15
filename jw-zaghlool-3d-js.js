
(function(){
'use strict';
var THREE = window.THREE;
const { BufferAttribute, BufferGeometry, Float32BufferAttribute, InstancedBufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, TriangleFanDrawMode, TriangleStripDrawMode, TrianglesDrawMode, Vector3, } = THREE;


function computeMikkTSpaceTangents( geometry, MikkTSpace, negateSign = true ) {

	if ( ! MikkTSpace || ! MikkTSpace.isReady ) {

		throw new Error( 'BufferGeometryUtils: Initialized MikkTSpace library required.' );

	}

	if ( ! geometry.hasAttribute( 'position' ) || ! geometry.hasAttribute( 'normal' ) || ! geometry.hasAttribute( 'uv' ) ) {

		throw new Error( 'BufferGeometryUtils: Tangents require "position", "normal", and "uv" attributes.' );

	}

	function getAttributeArray( attribute ) {

		if ( attribute.normalized || attribute.isInterleavedBufferAttribute ) {

			const dstArray = new Float32Array( attribute.count * attribute.itemSize );

			for ( let i = 0, j = 0; i < attribute.count; i ++ ) {

				dstArray[ j ++ ] = attribute.getX( i );
				dstArray[ j ++ ] = attribute.getY( i );

				if ( attribute.itemSize > 2 ) {

					dstArray[ j ++ ] = attribute.getZ( i );

				}

			}

			return dstArray;

		}

		if ( attribute.array instanceof Float32Array ) {

			return attribute.array;

		}

		return new Float32Array( attribute.array );

	}

	// MikkTSpace algorithm requires non-indexed input.

	const _geometry = geometry.index ? geometry.toNonIndexed() : geometry;

	// Compute vertex tangents.

	const tangents = MikkTSpace.generateTangents(

		getAttributeArray( _geometry.attributes.position ),
		getAttributeArray( _geometry.attributes.normal ),
		getAttributeArray( _geometry.attributes.uv )

	);

	// Texture coordinate convention of glTF differs from the apparent
	// default of the MikkTSpace library; .w component must be flipped.

	if ( negateSign ) {

		for ( let i = 3; i < tangents.length; i += 4 ) {

			tangents[ i ] *= - 1;

		}

	}

	//

	_geometry.setAttribute( 'tangent', new BufferAttribute( tangents, 4 ) );

	if ( geometry !== _geometry ) {

		geometry.copy( _geometry );

	}

	return geometry;

}

/**
 * @param  {Array<BufferGeometry>} geometries
 * @param  {Boolean} useGroups
 * @return {BufferGeometry}
 */
function mergeGeometries( geometries, useGroups = false ) {

	const isIndexed = geometries[ 0 ].index !== null;

	const attributesUsed = new Set( Object.keys( geometries[ 0 ].attributes ) );
	const morphAttributesUsed = new Set( Object.keys( geometries[ 0 ].morphAttributes ) );

	const attributes = {};
	const morphAttributes = {};

	const morphTargetsRelative = geometries[ 0 ].morphTargetsRelative;

	const mergedGeometry = new BufferGeometry();

	let offset = 0;

	for ( let i = 0; i < geometries.length; ++ i ) {

		const geometry = geometries[ i ];
		let attributesCount = 0;

		// ensure that all geometries are indexed, or none

		if ( isIndexed !== ( geometry.index !== null ) ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.' );
			return null;

		}

		// gather attributes, exit early if they're different

		for ( const name in geometry.attributes ) {

			if ( ! attributesUsed.has( name ) ) {

				console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. All geometries must have compatible attributes; make sure "' + name + '" attribute exists among all geometries, or in none of them.' );
				return null;

			}

			if ( attributes[ name ] === undefined ) attributes[ name ] = [];

			attributes[ name ].push( geometry.attributes[ name ] );

			attributesCount ++;

		}

		// ensure geometries have the same number of attributes

		if ( attributesCount !== attributesUsed.size ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. Make sure all geometries have the same number of attributes.' );
			return null;

		}

		// gather morph attributes, exit early if they're different

		if ( morphTargetsRelative !== geometry.morphTargetsRelative ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. .morphTargetsRelative must be consistent throughout all geometries.' );
			return null;

		}

		for ( const name in geometry.morphAttributes ) {

			if ( ! morphAttributesUsed.has( name ) ) {

				console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '.  .morphAttributes must be consistent throughout all geometries.' );
				return null;

			}

			if ( morphAttributes[ name ] === undefined ) morphAttributes[ name ] = [];

			morphAttributes[ name ].push( geometry.morphAttributes[ name ] );

		}

		if ( useGroups ) {

			let count;

			if ( isIndexed ) {

				count = geometry.index.count;

			} else if ( geometry.attributes.position !== undefined ) {

				count = geometry.attributes.position.count;

			} else {

				console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. The geometry must have either an index or a position attribute' );
				return null;

			}

			mergedGeometry.addGroup( offset, count, i );

			offset += count;

		}

	}

	// merge indices

	if ( isIndexed ) {

		let indexOffset = 0;
		const mergedIndex = [];

		for ( let i = 0; i < geometries.length; ++ i ) {

			const index = geometries[ i ].index;

			for ( let j = 0; j < index.count; ++ j ) {

				mergedIndex.push( index.getX( j ) + indexOffset );

			}

			indexOffset += geometries[ i ].attributes.position.count;

		}

		mergedGeometry.setIndex( mergedIndex );

	}

	// merge attributes

	for ( const name in attributes ) {

		const mergedAttribute = mergeAttributes( attributes[ name ] );

		if ( ! mergedAttribute ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the ' + name + ' attribute.' );
			return null;

		}

		mergedGeometry.setAttribute( name, mergedAttribute );

	}

	// merge morph attributes

	for ( const name in morphAttributes ) {

		const numMorphTargets = morphAttributes[ name ][ 0 ].length;

		if ( numMorphTargets === 0 ) break;

		mergedGeometry.morphAttributes = mergedGeometry.morphAttributes || {};
		mergedGeometry.morphAttributes[ name ] = [];

		for ( let i = 0; i < numMorphTargets; ++ i ) {

			const morphAttributesToMerge = [];

			for ( let j = 0; j < morphAttributes[ name ].length; ++ j ) {

				morphAttributesToMerge.push( morphAttributes[ name ][ j ][ i ] );

			}

			const mergedMorphAttribute = mergeAttributes( morphAttributesToMerge );

			if ( ! mergedMorphAttribute ) {

				console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the ' + name + ' morphAttribute.' );
				return null;

			}

			mergedGeometry.morphAttributes[ name ].push( mergedMorphAttribute );

		}

	}

	return mergedGeometry;

}

/**
 * @param {Array<BufferAttribute>} attributes
 * @return {BufferAttribute}
 */
function mergeAttributes( attributes ) {

	let TypedArray;
	let itemSize;
	let normalized;
	let gpuType = - 1;
	let arrayLength = 0;

	for ( let i = 0; i < attributes.length; ++ i ) {

		const attribute = attributes[ i ];

		if ( attribute.isInterleavedBufferAttribute ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeAttributes() failed. InterleavedBufferAttributes are not supported.' );
			return null;

		}

		if ( TypedArray === undefined ) TypedArray = attribute.array.constructor;
		if ( TypedArray !== attribute.array.constructor ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.' );
			return null;

		}

		if ( itemSize === undefined ) itemSize = attribute.itemSize;
		if ( itemSize !== attribute.itemSize ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.' );
			return null;

		}

		if ( normalized === undefined ) normalized = attribute.normalized;
		if ( normalized !== attribute.normalized ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.' );
			return null;

		}

		if ( gpuType === - 1 ) gpuType = attribute.gpuType;
		if ( gpuType !== attribute.gpuType ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.' );
			return null;

		}

		arrayLength += attribute.array.length;

	}

	const array = new TypedArray( arrayLength );
	let offset = 0;

	for ( let i = 0; i < attributes.length; ++ i ) {

		array.set( attributes[ i ].array, offset );

		offset += attributes[ i ].array.length;

	}

	const result = new BufferAttribute( array, itemSize, normalized );
	if ( gpuType !== undefined ) {

		result.gpuType = gpuType;

	}

	return result;

}

/**
 * @param {BufferAttribute}
 * @return {BufferAttribute}
 */
function deepCloneAttribute( attribute ) {

	if ( attribute.isInstancedInterleavedBufferAttribute || attribute.isInterleavedBufferAttribute ) {

		return deinterleaveAttribute( attribute );

	}

	if ( attribute.isInstancedBufferAttribute ) {

		return new InstancedBufferAttribute().copy( attribute );

	}

	return new BufferAttribute().copy( attribute );

}

/**
 * @param {Array<BufferAttribute>} attributes
 * @return {Array<InterleavedBufferAttribute>}
 */
function interleaveAttributes( attributes ) {

	// Interleaves the provided attributes into an InterleavedBuffer and returns
	// a set of InterleavedBufferAttributes for each attribute
	let TypedArray;
	let arrayLength = 0;
	let stride = 0;

	// calculate the length and type of the interleavedBuffer
	for ( let i = 0, l = attributes.length; i < l; ++ i ) {

		const attribute = attributes[ i ];

		if ( TypedArray === undefined ) TypedArray = attribute.array.constructor;
		if ( TypedArray !== attribute.array.constructor ) {

			console.error( 'AttributeBuffers of different types cannot be interleaved' );
			return null;

		}

		arrayLength += attribute.array.length;
		stride += attribute.itemSize;

	}

	// Create the set of buffer attributes
	const interleavedBuffer = new InterleavedBuffer( new TypedArray( arrayLength ), stride );
	let offset = 0;
	const res = [];
	const getters = [ 'getX', 'getY', 'getZ', 'getW' ];
	const setters = [ 'setX', 'setY', 'setZ', 'setW' ];

	for ( let j = 0, l = attributes.length; j < l; j ++ ) {

		const attribute = attributes[ j ];
		const itemSize = attribute.itemSize;
		const count = attribute.count;
		const iba = new InterleavedBufferAttribute( interleavedBuffer, itemSize, offset, attribute.normalized );
		res.push( iba );

		offset += itemSize;

		// Move the data for each attribute into the new interleavedBuffer
		// at the appropriate offset
		for ( let c = 0; c < count; c ++ ) {

			for ( let k = 0; k < itemSize; k ++ ) {

				iba[ setters[ k ] ]( c, attribute[ getters[ k ] ]( c ) );

			}

		}

	}

	return res;

}

// returns a new, non-interleaved version of the provided attribute
function deinterleaveAttribute( attribute ) {

	const cons = attribute.data.array.constructor;
	const count = attribute.count;
	const itemSize = attribute.itemSize;
	const normalized = attribute.normalized;

	const array = new cons( count * itemSize );
	let newAttribute;
	if ( attribute.isInstancedInterleavedBufferAttribute ) {

		newAttribute = new InstancedBufferAttribute( array, itemSize, normalized, attribute.meshPerAttribute );

	} else {

		newAttribute = new BufferAttribute( array, itemSize, normalized );

	}

	for ( let i = 0; i < count; i ++ ) {

		newAttribute.setX( i, attribute.getX( i ) );

		if ( itemSize >= 2 ) {

			newAttribute.setY( i, attribute.getY( i ) );

		}

		if ( itemSize >= 3 ) {

			newAttribute.setZ( i, attribute.getZ( i ) );

		}

		if ( itemSize >= 4 ) {

			newAttribute.setW( i, attribute.getW( i ) );

		}

	}

	return newAttribute;

}

// deinterleaves all attributes on the geometry
function deinterleaveGeometry( geometry ) {

	const attributes = geometry.attributes;
	const morphTargets = geometry.morphTargets;
	const attrMap = new Map();

	for ( const key in attributes ) {

		const attr = attributes[ key ];
		if ( attr.isInterleavedBufferAttribute ) {

			if ( ! attrMap.has( attr ) ) {

				attrMap.set( attr, deinterleaveAttribute( attr ) );

			}

			attributes[ key ] = attrMap.get( attr );

		}

	}

	for ( const key in morphTargets ) {

		const attr = morphTargets[ key ];
		if ( attr.isInterleavedBufferAttribute ) {

			if ( ! attrMap.has( attr ) ) {

				attrMap.set( attr, deinterleaveAttribute( attr ) );

			}

			morphTargets[ key ] = attrMap.get( attr );

		}

	}

}

/**
 * @param {BufferGeometry} geometry
 * @return {number}
 */
function estimateBytesUsed( geometry ) {

	// Return the estimated memory used by this geometry in bytes
	// Calculate using itemSize, count, and BYTES_PER_ELEMENT to account
	// for InterleavedBufferAttributes.
	let mem = 0;
	for ( const name in geometry.attributes ) {

		const attr = geometry.getAttribute( name );
		mem += attr.count * attr.itemSize * attr.array.BYTES_PER_ELEMENT;

	}

	const indices = geometry.getIndex();
	mem += indices ? indices.count * indices.itemSize * indices.array.BYTES_PER_ELEMENT : 0;
	return mem;

}

/**
 * @param {BufferGeometry} geometry
 * @param {number} tolerance
 * @return {BufferGeometry}
 */
function mergeVertices( geometry, tolerance = 1e-4 ) {

	tolerance = Math.max( tolerance, Number.EPSILON );

	// Generate an index buffer if the geometry doesn't have one, or optimize it
	// if it's already available.
	const hashToIndex = {};
	const indices = geometry.getIndex();
	const positions = geometry.getAttribute( 'position' );
	const vertexCount = indices ? indices.count : positions.count;

	// next value for triangle indices
	let nextIndex = 0;

	// attributes and new attribute arrays
	const attributeNames = Object.keys( geometry.attributes );
	const tmpAttributes = {};
	const tmpMorphAttributes = {};
	const newIndices = [];
	const getters = [ 'getX', 'getY', 'getZ', 'getW' ];
	const setters = [ 'setX', 'setY', 'setZ', 'setW' ];

	// Initialize the arrays, allocating space conservatively. Extra
	// space will be trimmed in the last step.
	for ( let i = 0, l = attributeNames.length; i < l; i ++ ) {

		const name = attributeNames[ i ];
		const attr = geometry.attributes[ name ];

		tmpAttributes[ name ] = new BufferAttribute(
			new attr.array.constructor( attr.count * attr.itemSize ),
			attr.itemSize,
			attr.normalized
		);

		const morphAttr = geometry.morphAttributes[ name ];
		if ( morphAttr ) {

			tmpMorphAttributes[ name ] = new BufferAttribute(
				new morphAttr.array.constructor( morphAttr.count * morphAttr.itemSize ),
				morphAttr.itemSize,
				morphAttr.normalized
			);

		}

	}

	// convert the error tolerance to an amount of decimal places to truncate to
	const halfTolerance = tolerance * 0.5;
	const exponent = Math.log10( 1 / tolerance );
	const hashMultiplier = Math.pow( 10, exponent );
	const hashAdditive = halfTolerance * hashMultiplier;
	for ( let i = 0; i < vertexCount; i ++ ) {

		const index = indices ? indices.getX( i ) : i;

		// Generate a hash for the vertex attributes at the current index 'i'
		let hash = '';
		for ( let j = 0, l = attributeNames.length; j < l; j ++ ) {

			const name = attributeNames[ j ];
			const attribute = geometry.getAttribute( name );
			const itemSize = attribute.itemSize;

			for ( let k = 0; k < itemSize; k ++ ) {

				// double tilde truncates the decimal value
				hash += `${ ~ ~ ( attribute[ getters[ k ] ]( index ) * hashMultiplier + hashAdditive ) },`;

			}

		}

		// Add another reference to the vertex if it's already
		// used by another index
		if ( hash in hashToIndex ) {

			newIndices.push( hashToIndex[ hash ] );

		} else {

			// copy data to the new index in the temporary attributes
			for ( let j = 0, l = attributeNames.length; j < l; j ++ ) {

				const name = attributeNames[ j ];
				const attribute = geometry.getAttribute( name );
				const morphAttr = geometry.morphAttributes[ name ];
				const itemSize = attribute.itemSize;
				const newarray = tmpAttributes[ name ];
				const newMorphArrays = tmpMorphAttributes[ name ];

				for ( let k = 0; k < itemSize; k ++ ) {

					const getterFunc = getters[ k ];
					const setterFunc = setters[ k ];
					newarray[ setterFunc ]( nextIndex, attribute[ getterFunc ]( index ) );

					if ( morphAttr ) {

						for ( let m = 0, ml = morphAttr.length; m < ml; m ++ ) {

							newMorphArrays[ m ][ setterFunc ]( nextIndex, morphAttr[ m ][ getterFunc ]( index ) );

						}

					}

				}

			}

			hashToIndex[ hash ] = nextIndex;
			newIndices.push( nextIndex );
			nextIndex ++;

		}

	}

	// generate result BufferGeometry
	const result = geometry.clone();
	for ( const name in geometry.attributes ) {

		const tmpAttribute = tmpAttributes[ name ];

		result.setAttribute( name, new BufferAttribute(
			tmpAttribute.array.slice( 0, nextIndex * tmpAttribute.itemSize ),
			tmpAttribute.itemSize,
			tmpAttribute.normalized,
		) );

		if ( ! ( name in tmpMorphAttributes ) ) continue;

		for ( let j = 0; j < tmpMorphAttributes[ name ].length; j ++ ) {

			const tmpMorphAttribute = tmpMorphAttributes[ name ][ j ];

			result.morphAttributes[ name ][ j ] = new BufferAttribute(
				tmpMorphAttribute.array.slice( 0, nextIndex * tmpMorphAttribute.itemSize ),
				tmpMorphAttribute.itemSize,
				tmpMorphAttribute.normalized,
			);

		}

	}

	// indices

	result.setIndex( newIndices );

	return result;

}

/**
 * @param {BufferGeometry} geometry
 * @param {number} drawMode
 * @return {BufferGeometry}
 */
function toTrianglesDrawMode( geometry, drawMode ) {

	if ( drawMode === TrianglesDrawMode ) {

		console.warn( 'THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles.' );
		return geometry;

	}

	if ( drawMode === TriangleFanDrawMode || drawMode === TriangleStripDrawMode ) {

		let index = geometry.getIndex();

		// generate index if not present

		if ( index === null ) {

			const indices = [];

			const position = geometry.getAttribute( 'position' );

			if ( position !== undefined ) {

				for ( let i = 0; i < position.count; i ++ ) {

					indices.push( i );

				}

				geometry.setIndex( indices );
				index = geometry.getIndex();

			} else {

				console.error( 'THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible.' );
				return geometry;

			}

		}

		//

		const numberOfTriangles = index.count - 2;
		const newIndices = [];

		if ( drawMode === TriangleFanDrawMode ) {

			// gl.TRIANGLE_FAN

			for ( let i = 1; i <= numberOfTriangles; i ++ ) {

				newIndices.push( index.getX( 0 ) );
				newIndices.push( index.getX( i ) );
				newIndices.push( index.getX( i + 1 ) );

			}

		} else {

			// gl.TRIANGLE_STRIP

			for ( let i = 0; i < numberOfTriangles; i ++ ) {

				if ( i % 2 === 0 ) {

					newIndices.push( index.getX( i ) );
					newIndices.push( index.getX( i + 1 ) );
					newIndices.push( index.getX( i + 2 ) );

				} else {

					newIndices.push( index.getX( i + 2 ) );
					newIndices.push( index.getX( i + 1 ) );
					newIndices.push( index.getX( i ) );

				}

			}

		}

		if ( ( newIndices.length / 3 ) !== numberOfTriangles ) {

			console.error( 'THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.' );

		}

		// build final geometry

		const newGeometry = geometry.clone();
		newGeometry.setIndex( newIndices );
		newGeometry.clearGroups();

		return newGeometry;

	} else {

		console.error( 'THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:', drawMode );
		return geometry;

	}

}

/**
 * Calculates the morphed attributes of a morphed/skinned BufferGeometry.
 * Helpful for Raytracing or Decals.
 * @param {Mesh | Line | Points} object An instance of Mesh, Line or Points.
 * @return {Object} An Object with original position/normal attributes and morphed ones.
 */
function computeMorphedAttributes( object ) {

	const _vA = new Vector3();
	const _vB = new Vector3();
	const _vC = new Vector3();

	const _tempA = new Vector3();
	const _tempB = new Vector3();
	const _tempC = new Vector3();

	const _morphA = new Vector3();
	const _morphB = new Vector3();
	const _morphC = new Vector3();

	function _calculateMorphedAttributeData(
		object,
		attribute,
		morphAttribute,
		morphTargetsRelative,
		a,
		b,
		c,
		modifiedAttributeArray
	) {

		_vA.fromBufferAttribute( attribute, a );
		_vB.fromBufferAttribute( attribute, b );
		_vC.fromBufferAttribute( attribute, c );

		const morphInfluences = object.morphTargetInfluences;

		if ( morphAttribute && morphInfluences ) {

			_morphA.set( 0, 0, 0 );
			_morphB.set( 0, 0, 0 );
			_morphC.set( 0, 0, 0 );

			for ( let i = 0, il = morphAttribute.length; i < il; i ++ ) {

				const influence = morphInfluences[ i ];
				const morph = morphAttribute[ i ];

				if ( influence === 0 ) continue;

				_tempA.fromBufferAttribute( morph, a );
				_tempB.fromBufferAttribute( morph, b );
				_tempC.fromBufferAttribute( morph, c );

				if ( morphTargetsRelative ) {

					_morphA.addScaledVector( _tempA, influence );
					_morphB.addScaledVector( _tempB, influence );
					_morphC.addScaledVector( _tempC, influence );

				} else {

					_morphA.addScaledVector( _tempA.sub( _vA ), influence );
					_morphB.addScaledVector( _tempB.sub( _vB ), influence );
					_morphC.addScaledVector( _tempC.sub( _vC ), influence );

				}

			}

			_vA.add( _morphA );
			_vB.add( _morphB );
			_vC.add( _morphC );

		}

		if ( object.isSkinnedMesh ) {

			object.applyBoneTransform( a, _vA );
			object.applyBoneTransform( b, _vB );
			object.applyBoneTransform( c, _vC );

		}

		modifiedAttributeArray[ a * 3 + 0 ] = _vA.x;
		modifiedAttributeArray[ a * 3 + 1 ] = _vA.y;
		modifiedAttributeArray[ a * 3 + 2 ] = _vA.z;
		modifiedAttributeArray[ b * 3 + 0 ] = _vB.x;
		modifiedAttributeArray[ b * 3 + 1 ] = _vB.y;
		modifiedAttributeArray[ b * 3 + 2 ] = _vB.z;
		modifiedAttributeArray[ c * 3 + 0 ] = _vC.x;
		modifiedAttributeArray[ c * 3 + 1 ] = _vC.y;
		modifiedAttributeArray[ c * 3 + 2 ] = _vC.z;

	}

	const geometry = object.geometry;
	const material = object.material;

	let a, b, c;
	const index = geometry.index;
	const positionAttribute = geometry.attributes.position;
	const morphPosition = geometry.morphAttributes.position;
	const morphTargetsRelative = geometry.morphTargetsRelative;
	const normalAttribute = geometry.attributes.normal;
	const morphNormal = geometry.morphAttributes.position;

	const groups = geometry.groups;
	const drawRange = geometry.drawRange;
	let i, j, il, jl;
	let group;
	let start, end;

	const modifiedPosition = new Float32Array( positionAttribute.count * positionAttribute.itemSize );
	const modifiedNormal = new Float32Array( normalAttribute.count * normalAttribute.itemSize );

	if ( index !== null ) {

		// indexed buffer geometry

		if ( Array.isArray( material ) ) {

			for ( i = 0, il = groups.length; i < il; i ++ ) {

				group = groups[ i ];

				start = Math.max( group.start, drawRange.start );
				end = Math.min( ( group.start + group.count ), ( drawRange.start + drawRange.count ) );

				for ( j = start, jl = end; j < jl; j += 3 ) {

					a = index.getX( j );
					b = index.getX( j + 1 );
					c = index.getX( j + 2 );

					_calculateMorphedAttributeData(
						object,
						positionAttribute,
						morphPosition,
						morphTargetsRelative,
						a, b, c,
						modifiedPosition
					);

					_calculateMorphedAttributeData(
						object,
						normalAttribute,
						morphNormal,
						morphTargetsRelative,
						a, b, c,
						modifiedNormal
					);

				}

			}

		} else {

			start = Math.max( 0, drawRange.start );
			end = Math.min( index.count, ( drawRange.start + drawRange.count ) );

			for ( i = start, il = end; i < il; i += 3 ) {

				a = index.getX( i );
				b = index.getX( i + 1 );
				c = index.getX( i + 2 );

				_calculateMorphedAttributeData(
					object,
					positionAttribute,
					morphPosition,
					morphTargetsRelative,
					a, b, c,
					modifiedPosition
				);

				_calculateMorphedAttributeData(
					object,
					normalAttribute,
					morphNormal,
					morphTargetsRelative,
					a, b, c,
					modifiedNormal
				);

			}

		}

	} else {

		// non-indexed buffer geometry

		if ( Array.isArray( material ) ) {

			for ( i = 0, il = groups.length; i < il; i ++ ) {

				group = groups[ i ];

				start = Math.max( group.start, drawRange.start );
				end = Math.min( ( group.start + group.count ), ( drawRange.start + drawRange.count ) );

				for ( j = start, jl = end; j < jl; j += 3 ) {

					a = j;
					b = j + 1;
					c = j + 2;

					_calculateMorphedAttributeData(
						object,
						positionAttribute,
						morphPosition,
						morphTargetsRelative,
						a, b, c,
						modifiedPosition
					);

					_calculateMorphedAttributeData(
						object,
						normalAttribute,
						morphNormal,
						morphTargetsRelative,
						a, b, c,
						modifiedNormal
					);

				}

			}

		} else {

			start = Math.max( 0, drawRange.start );
			end = Math.min( positionAttribute.count, ( drawRange.start + drawRange.count ) );

			for ( i = start, il = end; i < il; i += 3 ) {

				a = i;
				b = i + 1;
				c = i + 2;

				_calculateMorphedAttributeData(
					object,
					positionAttribute,
					morphPosition,
					morphTargetsRelative,
					a, b, c,
					modifiedPosition
				);

				_calculateMorphedAttributeData(
					object,
					normalAttribute,
					morphNormal,
					morphTargetsRelative,
					a, b, c,
					modifiedNormal
				);

			}

		}

	}

	const morphedPositionAttribute = new Float32BufferAttribute( modifiedPosition, 3 );
	const morphedNormalAttribute = new Float32BufferAttribute( modifiedNormal, 3 );

	return {

		positionAttribute: positionAttribute,
		normalAttribute: normalAttribute,
		morphedPositionAttribute: morphedPositionAttribute,
		morphedNormalAttribute: morphedNormalAttribute

	};

}

function mergeGroups( geometry ) {

	if ( geometry.groups.length === 0 ) {

		console.warn( 'THREE.BufferGeometryUtils.mergeGroups(): No groups are defined. Nothing to merge.' );
		return geometry;

	}

	let groups = geometry.groups;

	// sort groups by material index

	groups = groups.sort( ( a, b ) => {

		if ( a.materialIndex !== b.materialIndex ) return a.materialIndex - b.materialIndex;

		return a.start - b.start;

	} );

	// create index for non-indexed geometries

	if ( geometry.getIndex() === null ) {

		const positionAttribute = geometry.getAttribute( 'position' );
		const indices = [];

		for ( let i = 0; i < positionAttribute.count; i += 3 ) {

			indices.push( i, i + 1, i + 2 );

		}

		geometry.setIndex( indices );

	}

	// sort index

	const index = geometry.getIndex();

	const newIndices = [];

	for ( let i = 0; i < groups.length; i ++ ) {

		const group = groups[ i ];

		const groupStart = group.start;
		const groupLength = groupStart + group.count;

		for ( let j = groupStart; j < groupLength; j ++ ) {

			newIndices.push( index.getX( j ) );

		}

	}

	geometry.dispose(); // Required to force buffer recreation
	geometry.setIndex( newIndices );

	// update groups indices

	let start = 0;

	for ( let i = 0; i < groups.length; i ++ ) {

		const group = groups[ i ];

		group.start = start;
		start += group.count;

	}

	// merge groups

	let currentGroup = groups[ 0 ];

	geometry.groups = [ currentGroup ];

	for ( let i = 1; i < groups.length; i ++ ) {

		const group = groups[ i ];

		if ( currentGroup.materialIndex === group.materialIndex ) {

			currentGroup.count += group.count;

		} else {

			currentGroup = group;
			geometry.groups.push( currentGroup );

		}

	}

	return geometry;

}


/**
 * Modifies the supplied geometry if it is non-indexed, otherwise creates a new,
 * non-indexed geometry. Returns the geometry with smooth normals everywhere except
 * faces that meet at an angle greater than the crease angle.
 *
 * @param {BufferGeometry} geometry
 * @param {number} [creaseAngle]
 * @return {BufferGeometry}
 */
function toCreasedNormals( geometry, creaseAngle = Math.PI / 3 /* 60 degrees */ ) {

	const creaseDot = Math.cos( creaseAngle );
	const hashMultiplier = ( 1 + 1e-10 ) * 1e2;

	// reusable vectors
	const verts = [ new Vector3(), new Vector3(), new Vector3() ];
	const tempVec1 = new Vector3();
	const tempVec2 = new Vector3();
	const tempNorm = new Vector3();
	const tempNorm2 = new Vector3();

	// hashes a vector
	function hashVertex( v ) {

		const x = ~ ~ ( v.x * hashMultiplier );
		const y = ~ ~ ( v.y * hashMultiplier );
		const z = ~ ~ ( v.z * hashMultiplier );
		return `${x},${y},${z}`;

	}

	// BufferGeometry.toNonIndexed() warns if the geometry is non-indexed
	// and returns the original geometry
	const resultGeometry = geometry.index ? geometry.toNonIndexed() : geometry;
	const posAttr = resultGeometry.attributes.position;
	const vertexMap = {};

	// find all the normals shared by commonly located vertices
	for ( let i = 0, l = posAttr.count / 3; i < l; i ++ ) {

		const i3 = 3 * i;
		const a = verts[ 0 ].fromBufferAttribute( posAttr, i3 + 0 );
		const b = verts[ 1 ].fromBufferAttribute( posAttr, i3 + 1 );
		const c = verts[ 2 ].fromBufferAttribute( posAttr, i3 + 2 );

		tempVec1.subVectors( c, b );
		tempVec2.subVectors( a, b );

		// add the normal to the map for all vertices
		const normal = new Vector3().crossVectors( tempVec1, tempVec2 ).normalize();
		for ( let n = 0; n < 3; n ++ ) {

			const vert = verts[ n ];
			const hash = hashVertex( vert );
			if ( ! ( hash in vertexMap ) ) {

				vertexMap[ hash ] = [];

			}

			vertexMap[ hash ].push( normal );

		}

	}

	// average normals from all vertices that share a common location if they are within the
	// provided crease threshold
	const normalArray = new Float32Array( posAttr.count * 3 );
	const normAttr = new BufferAttribute( normalArray, 3, false );
	for ( let i = 0, l = posAttr.count / 3; i < l; i ++ ) {

		// get the face normal for this vertex
		const i3 = 3 * i;
		const a = verts[ 0 ].fromBufferAttribute( posAttr, i3 + 0 );
		const b = verts[ 1 ].fromBufferAttribute( posAttr, i3 + 1 );
		const c = verts[ 2 ].fromBufferAttribute( posAttr, i3 + 2 );

		tempVec1.subVectors( c, b );
		tempVec2.subVectors( a, b );

		tempNorm.crossVectors( tempVec1, tempVec2 ).normalize();

		// average all normals that meet the threshold and set the normal value
		for ( let n = 0; n < 3; n ++ ) {

			const vert = verts[ n ];
			const hash = hashVertex( vert );
			const otherNormals = vertexMap[ hash ];
			tempNorm2.set( 0, 0, 0 );

			for ( let k = 0, lk = otherNormals.length; k < lk; k ++ ) {

				const otherNorm = otherNormals[ k ];
				if ( tempNorm.dot( otherNorm ) > creaseDot ) {

					tempNorm2.add( otherNorm );

				}

			}

			tempNorm2.normalize();
			normAttr.setXYZ( i3 + n, tempNorm2.x, tempNorm2.y, tempNorm2.z );

		}

	}

	resultGeometry.setAttribute( 'normal', normAttr );
	return resultGeometry;

}

function mergeBufferGeometries( geometries, useGroups = false ) {

	console.warn( 'THREE.BufferGeometryUtils: mergeBufferGeometries() has been renamed to mergeGeometries().' ); // @deprecated, r151
	return mergeGeometries( geometries, useGroups );

}

function mergeBufferAttributes( attributes ) {

	console.warn( 'THREE.BufferGeometryUtils: mergeBufferAttributes() has been renamed to mergeAttributes().' ); // @deprecated, r151
	return mergeAttributes( attributes );

}



const PAL = {
  fur:      0xb26c36,
  furDark:  0x8a4c22,
  cream:    0xf6dcb4,
  belly:    0xf6e0c4,
  belly2:   0xbb7644,
  hoodie:   0x2c2c86,
  hoodie2:  0x232368,
  accent:   0x8a35d8,
  strap:    0x7b3fe4,
  pad:      0x6b3a1c,
  nose:     0x3a2113,
  frame:    0x2a2320,
  white:    0xfdfbf7,
  iris:     0x7b4a22,
  pupil:    0x140d08,
  shine:    0xffffff,
  badge:    0xe9d9ff,
  mouth:    0x3d1a12,
  tongue:   0xd9737a,
};

function colorize(geo, hex, shade = 1) {
  const c = new THREE.Color(hex);
  if (shade !== 1) c.multiplyScalar(shade);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

function part(geo, hex, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], shade = 1 } = {}) {
  const g = geo.clone();
  g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(...scale)));
  g.userData.hex = hex;
  return colorize(g, hex, shade);
}

const sphere = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h);
const capsule = (r, l, cs = 4, rs = 14) => new THREE.CapsuleGeometry(r, l, cs, rs);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const torus = (r, t, rs = 8, ts = 20) => new THREE.TorusGeometry(r, t, rs, ts);
const cyl = (rt, rb, h, rs = 10) => new THREE.CylinderGeometry(rt, rb, h, rs);

// ---------------------------------------------------------------- skeleton
const SKEL = {
  root:       { p: [0, 0, 0],        parent: null },
  hips:       { p: [0, 0.60, 0],     parent: 'root' },
  spine:      { p: [0, 0.92, 0],     parent: 'hips' },
  chest:      { p: [0, 1.20, 0],     parent: 'spine' },
  neck:       { p: [0, 1.52, 0],     parent: 'chest' },
  head:       { p: [0, 1.60, 0],     parent: 'neck' },
  earL:       { p: [0.40, 2.06, -0.04], parent: 'head' },
  earR:       { p: [-0.40, 2.06, -0.04], parent: 'head' },
  jaw:        { p: [0, 1.72, 0.22],  parent: 'head' },
  shoulderL:  { p: [0.44, 1.36, 0],  parent: 'chest' },
  armL:       { p: [0.62, 1.30, 0],  parent: 'shoulderL' },
  foreL:      { p: [0.68, 0.94, 0.02], parent: 'armL' },
  handL:      { p: [0.70, 0.66, 0.04], parent: 'foreL' },
  shoulderR:  { p: [-0.44, 1.36, 0], parent: 'chest' },
  armR:       { p: [-0.62, 1.30, 0], parent: 'shoulderR' },
  foreR:      { p: [-0.68, 0.94, 0.02], parent: 'armR' },
  handR:      { p: [-0.70, 0.66, 0.04], parent: 'foreR' },
  thighL:     { p: [0.26, 0.54, 0],  parent: 'hips' },
  shinL:      { p: [0.27, 0.28, 0],  parent: 'thighL' },
  footL:      { p: [0.28, 0.06, 0.06], parent: 'shinL' },
  thighR:     { p: [-0.26, 0.54, 0], parent: 'hips' },
  shinR:      { p: [-0.27, 0.28, 0], parent: 'thighR' },
  footR:      { p: [-0.28, 0.06, 0.06], parent: 'shinR' },
};

function buildBones() {
  const bones = {};
  for (const [name, d] of Object.entries(SKEL)) {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(...d.p);
    bones[name] = b;
  }
  for (const [name, d] of Object.entries(SKEL)) {
    if (d.parent) bones[d.parent].add(bones[name]);
  }
  // child positions are world-rest minus parent world-rest
  for (const [name, d] of Object.entries(SKEL)) {
    if (!d.parent) continue;
    const pp = SKEL[d.parent].p;
    bones[name].position.set(d.p[0] - pp[0], d.p[1] - pp[1], d.p[2] - pp[2]);
  }
  return bones;
}

// ---------------------------------------------------------------- body mesh
function buildBody() {
  const P = [];
  let cur = 'chest';
  const CLOTH = new Set([PAL.hoodie, PAL.hoodie2, PAL.accent, PAL.strap, PAL.badge, PAL.white]);
  const A = (g) => P.push({ g, bone: cur, cloth: CLOTH.has(g.userData.hex) });
  const W = (bone) => { cur = bone; };
  const barXY = (x1, y1, x2, y2, w, z, hex) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    A(part(box(len, w, 0.02), hex, { pos: [(x1 + x2) / 2, (y1 + y2) / 2, z], rot: [0, 0.18, ang] }));
  };

  // ---- torso: hoodie over a bare belly ----
  A(part(sphere(0.47), PAL.hoodie, { pos: [0, 1.06, 0], scale: [1.07, 1.02, 0.92] }));
  A(part(sphere(0.44), PAL.hoodie, { pos: [0, 0.90, 0], scale: [1.09, 0.86, 0.94], shade: 0.97 }));
  // cream belly showing below the hem
  A(part(sphere(0.300), PAL.belly2, { pos: [0, 0.620, 0.045], scale: [1.08, 0.92, 0.94] }));
  // hem edge
  A(part(torus(0.372, 0.032, 7, 22), PAL.hoodie2, { pos: [0, 0.712, 0], rot: [Math.PI / 2, 0, 0], scale: [1.06, 0.94, 1] }));
  // neck (fur)
  A(part(cyl(0.19, 0.22, 0.20, 12), PAL.fur, { pos: [0, 1.50, 0.01] }));
  // hood behind the head
  A(part(sphere(0.34), PAL.hoodie2, { pos: [0, 1.58, -0.16], scale: [1.02, 0.60, 0.86] }));
  // collar opening
  A(part(torus(0.235, 0.05, 7, 20), PAL.accent, { pos: [0, 1.52, 0.03], rot: [1.30, 0, 0], scale: [1.0, 0.92, 1] }));
  // drawstrings
  A(part(cyl(0.013, 0.013, 0.19, 8), PAL.accent, { pos: [0.075, 1.34, 0.36], rot: [0.16, 0, 0.06] }));
  A(part(cyl(0.013, 0.013, 0.17, 8), PAL.accent, { pos: [-0.085, 1.35, 0.36], rot: [0.16, 0, -0.05] }));
  // backpack straps sitting on the chest
  for (const s of [1, -1]) {
    A(part(box(0.085, 0.40, 0.05), PAL.strap, { pos: [s * 0.235, 1.19, 0.355], rot: [-0.06, s * -0.20, s * 0.10] }));
    A(part(box(0.075, 0.045, 0.035), PAL.badge, { pos: [s * 0.245, 0.995, 0.385], rot: [-0.06, s * -0.20, s * 0.10] }));
  }
  // badge on the chest
  A(part(box(0.185, 0.185, 0.032), PAL.white, { pos: [0.15, 1.13, 0.415], rot: [0, 0.18, 0] }));
  A(part(box(0.155, 0.155, 0.012), PAL.badge, { pos: [0.15, 1.13, 0.432], rot: [0, 0.18, 0] }));
  barXY(0.098, 1.126, 0.136, 1.088, 0.032, 0.441, PAL.accent);
  barXY(0.136, 1.088, 0.206, 1.170, 0.034, 0.441, PAL.accent);

  // ---- head ----
  W('head');
  A(part(sphere(0.52), PAL.fur, { pos: [0, 2.00, 0], scale: [1.07, 1.01, 0.98] }));
  A(part(sphere(0.095), PAL.fur, { pos: [0.03, 2.505, 0.09], scale: [0.85, 1.45, 0.85], rot: [0.30, 0, 0.20], shade: 0.94 }));
  A(part(sphere(0.078), PAL.fur, { pos: [-0.075, 2.485, 0.045], scale: [0.85, 1.30, 0.85], rot: [0.22, 0, -0.35], shade: 0.94 }));
  A(part(sphere(0.062), PAL.fur, { pos: [0.135, 2.465, 0.055], scale: [0.85, 1.15, 0.85], rot: [0.18, 0, 0.55], shade: 0.94 }));
  for (const s of [1, -1]) {
    W(s > 0 ? 'earL' : 'earR');
    A(part(sphere(0.195), PAL.fur, { pos: [s * 0.435, 2.33, -0.04], scale: [1, 1.02, 0.66] }));
    A(part(sphere(0.118), PAL.cream, { pos: [s * 0.445, 2.33, 0.055], scale: [1, 1.0, 0.40] }));
  }
  W('head');
  // muzzle + nose + smile
  A(part(sphere(0.262), PAL.cream, { pos: [0, 1.868, 0.375], scale: [1.14, 0.90, 0.76] }));
  A(part(sphere(0.076), PAL.nose, { pos: [0, 1.928, 0.588], scale: [1.42, 0.92, 0.82] }));
  A(part(new THREE.TorusGeometry(0.086, 0.016, 6, 22, 2.3), PAL.nose,
         { pos: [0, 1.840, 0.568], rot: [0.10, 0, -2.66], scale: [1.10, 1.0, 1] }));
  

  // ---- arms ----
  for (const s of [1, -1]) {
    W('chest');
    A(part(sphere(0.185), PAL.hoodie, { pos: [s * 0.435, 1.27, 0], scale: [1, 1, 0.95] }));
    W(s > 0 ? 'armL' : 'armR');
    A(part(sphere(0.168), PAL.hoodie, { pos: [s * 0.520, 1.235, 0], scale: [1, 1, 0.95] }));
    A(part(capsule(0.150, 0.26), PAL.hoodie, { pos: [s * 0.545, 1.10, 0], rot: [0, 0, s * 0.13], scale: [1, 1, 0.95] }));
    A(part(sphere(0.145), PAL.hoodie, { pos: [s * 0.600, 0.935, 0.01], scale: [1, 1, 0.95] }));
    W(s > 0 ? 'foreL' : 'foreR');
    A(part(capsule(0.138, 0.22), PAL.hoodie, { pos: [s * 0.625, 0.80, 0.02], rot: [0, 0, s * 0.05], scale: [1, 1, 0.95] }));
    A(part(torus(0.136, 0.021, 6, 14), PAL.accent, { pos: [s * 0.645, 0.675, 0.03], rot: [Math.PI / 2, 0, 0] }));
    W(s > 0 ? 'handL' : 'handR');
    A(part(sphere(0.186), PAL.fur, { pos: [s * 0.655, 0.520, 0.045], scale: [1.06, 1.06, 0.96] }));
    for (const [dx, dy] of [[-0.128, 0.012], [-0.043, 0.0], [0.043, 0.0], [0.128, 0.012]]) {
      A(part(sphere(0.063), PAL.fur, { pos: [s * 0.655 + dx, 0.392 + dy, 0.072], scale: [1.0, 1.12, 1.0] }));
    }
    A(part(sphere(0.108), PAL.cream, { pos: [s * 0.655, 0.514, 0.148], scale: [1.16, 1.18, 0.44] }));
  }
  // ---- legs ----
  for (const s of [1, -1]) {
    W(s > 0 ? 'thighL' : 'thighR');
    A(part(capsule(0.18, 0.14), PAL.belly2, { pos: [s * 0.25, 0.42, 0], scale: [1, 1, 0.98] }));
    W(s > 0 ? 'shinL' : 'shinR');
    A(part(capsule(0.150, 0.10), PAL.fur, { pos: [s * 0.27, 0.22, 0.01] }));
    W(s > 0 ? 'footL' : 'footR');
    A(part(sphere(0.17), PAL.fur, { pos: [s * 0.27, 0.085, 0.08], scale: [1.0, 0.62, 1.30] }));
    A(part(sphere(0.072), PAL.pad, { pos: [s * 0.27, 0.045, 0.245], scale: [1.4, 0.7, 0.5] }));
  }
  const mergeGroup = (list) => {
    const merged = mergeGeometries(list.map(p => p.g), false);
    merged.computeVertexNormals();
    const ranges = [];
    let start = 0;
    for (const p of list) {
      const n = p.g.attributes.position.count;
      ranges.push({ start, count: n, bone: p.bone });
      start += n;
    }
    return { geo: merged, ranges };
  };
  return { fur: mergeGroup(P.filter(p => !p.cloth)), cloth: mergeGroup(P.filter(p => p.cloth)) };
}

// ---------------------------------------------------------------- skinning
function segDist(p, a, b) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
  const apx = p[0] - a[0], apy = p[1] - a[1], apz = p[2] - a[2];
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / (abx * abx + aby * aby + abz * abz || 1)));
  const dx = apx - abx * t, dy = apy - aby * t, dz = apz - abz * t;
  return Math.hypot(dx, dy, dz);
}

function createBear() {
  const bones = buildBones();
  const boneList = Object.values(bones);
  const idx = {};
  boneList.forEach((b, i) => { idx[b.name] = i; });

  // skin segments: bone -> parent world position
  const segs = [];
  for (const [name, d] of Object.entries(SKEL)) {
    if (!d.parent) continue;
    segs.push({ bone: name, a: SKEL[d.parent].p, b: d.p, side: name.endsWith('L') ? 1 : name.endsWith('R') ? -1 : 0 });
  }

  const built = buildBody();
  const applyRigidSkin = (chunk) => {
    const g = chunk.geo;
    const cnt = g.attributes.position.count;
    const si = new Uint16Array(cnt * 4);
    const sw = new Float32Array(cnt * 4);
    for (const r of chunk.ranges) {
      const bi = idx[r.bone];
      for (let i = r.start; i < r.start + r.count; i++) {
        si[i * 4] = bi; sw[i * 4] = 1;
        si[i * 4 + 1] = bi; si[i * 4 + 2] = bi; si[i * 4 + 3] = bi;
      }
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    return g;
  };
  const furGeo = applyRigidSkin(built.fur);
  const clothGeo = applyRigidSkin(built.cloth);
  const geo = furGeo;
  const pos = furGeo.attributes.position;
  const n = pos.count;
  const skinIndex = furGeo.attributes.skinIndex.array;
  const skinWeight = furGeo.attributes.skinWeight.array;
  const v = [0, 0, 0];
  if (true) for (let i = 0; i < n; i++) {
    v[0] = pos.getX(i); v[1] = pos.getY(i); v[2] = pos.getZ(i);
    const cand = [];
    const isArm = (n) => n === 'armL' || n === 'armR' || n === 'foreL' || n === 'foreR' || n === 'handL' || n === 'handR';
    for (const s of segs) {
      if (s.side !== 0 && Math.sign(v[0]) !== 0 && Math.sign(v[0]) !== s.side && Math.abs(v[0]) > 0.16) continue;
      if (isArm(s.bone) && (Math.abs(v[0]) < 0.40 || v[1] > 1.34)) continue;
      cand.push({ name: s.bone, d: segDist(v, s.a, s.b) });
    }
    cand.sort((p, q) => p.d - q.d);
    const best = cand.slice(0, 3);
    let sum = 0;
    const w = best.map(c => { const x = 1 / Math.pow(c.d + 0.06, 3.2); sum += x; return x; });
    for (let k = 0; k < 4; k++) {
      skinIndex[i * 4 + k] = k < best.length ? idx[best[k].name] : 0;
      skinWeight[i * 4 + k] = k < best.length ? w[k] / sum : 0;
    }
  }
  const furMat2 = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.0, flatShading: false });
  const clothMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.50, metalness: 0.03, flatShading: false });
  const mesh = new THREE.SkinnedMesh(furGeo, furMat2);
  const clothMesh = new THREE.SkinnedMesh(clothGeo, clothMat);
  mesh.add(bones.root);
  mesh.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(boneList);
  mesh.bind(skeleton);
  clothMesh.bind(skeleton);

  // ---- face parts, rigid on the head bone ----
  const face = new THREE.Group();
  const eyeMat = new THREE.MeshStandardMaterial({ color: PAL.white, roughness: 0.22 });
  const irisMat = new THREE.MeshStandardMaterial({ color: PAL.iris, roughness: 0.28 });
  const pupMat = new THREE.MeshStandardMaterial({ color: PAL.pupil, roughness: 0.22 });
  const shineMat = new THREE.MeshStandardMaterial({ color: PAL.shine, roughness: 0.08 });
  const frameMat = new THREE.MeshStandardMaterial({ color: PAL.frame, roughness: 0.34, metalness: 0.15 });
  const furMat = new THREE.MeshStandardMaterial({ color: PAL.fur, roughness: 0.88 });
  const eyes = [];
  for (const s of [1, -1]) {
    const eg = new THREE.Group();
    eg.position.set(s * 0.172, 2.052, 0.430);
    const eye = new THREE.Mesh(sphere(0.139, 20, 16), eyeMat);
    eye.position.set(0, 0, -0.005); eye.scale.set(0.96, 1.02, 0.62); eg.add(eye);
    const iris = new THREE.Mesh(sphere(0.088, 20, 16), irisMat);
    iris.position.set(s * 0.002, -0.008, 0.090); iris.scale.set(1, 1.02, 0.42); eg.add(iris);
    const pup = new THREE.Mesh(sphere(0.045, 16, 12), pupMat);
    pup.position.set(s * 0.004, -0.012, 0.114); pup.scale.set(1, 1.02, 0.40); eg.add(pup);
    const sh = new THREE.Mesh(sphere(0.029, 12, 10), shineMat);
    sh.position.set(s * 0.036, 0.040, 0.126); eg.add(sh);
    const sh2 = new THREE.Mesh(sphere(0.011, 10, 8), shineMat);
    sh2.position.set(s * -0.030, -0.042, 0.124); eg.add(sh2);
    const lid = new THREE.Mesh(sphere(0.132, 18, 14), furMat);
    lid.position.set(0, 0.100, -0.014); lid.scale.set(1.02, 0.38, 0.55); eg.add(lid);
    face.add(eg); eyes.push({ group: eg, side: s });
    const ring = new THREE.Mesh(torus(0.164, 0.026, 8, 30), frameMat);
    ring.position.set(s * 0.172, 2.048, 0.549); ring.rotation.set(0.05, s * -0.10, 0); face.add(ring);
    const temple = new THREE.Mesh(box(0.29, 0.023, 0.023), frameMat);
    temple.position.set(s * 0.362, 2.052, 0.372); temple.rotation.set(0.04, s * 1.27, 0); face.add(temple);
  }
  const bridge = new THREE.Mesh(box(0.115, 0.024, 0.024), frameMat);
  bridge.position.set(0, 2.074, 0.534); bridge.rotation.set(0.05, 0, 0); face.add(bridge);
  bones.head.add(face);
  face.position.set(-SKEL.head.p[0], -SKEL.head.p[1], -SKEL.head.p[2]);

  const group = new THREE.Group();
  group.add(mesh);
  group.add(clothMesh);
  return { group, mesh, clothMesh, bones, boneList, face, eyes };
}

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const spring = (t, f, d) => (t <= 0 ? 0 : Math.exp(-d * t) * Math.sin(TAU * f * t));

const BLINKS = [0.85, 2.15, 2.95, 4.60, 5.90, 7.35, 8.10, 9.65, 11.2, 12.7];

function createRig(bear) {
  const B = bear.bones;
  const eyes = bear.eyes || [];
  const set = (b, x, y, z) => { B[b].rotation.set(x, y, z); };
  let faceYaw = 0;

  function blinkAmount(t) {
    let a = 0;
    for (const b of BLINKS) {
      const d = t - b;
      if (d > -0.05 && d < 0.22) a = Math.max(a, Math.sin(Math.PI * clamp(d / 0.18, 0, 1)));
    }
    return a;
  }

  function pose(t, st = {}) {
    const look = st.look || { x: 0, y: 0 };
    const tapAge = st.tapAge ?? 99;
    const waveAge = st.waveAge ?? 99;

    const br = Math.sin(TAU * 0.30 * t);
    const sway = Math.sin(TAU * 0.17 * t);
    const sway2 = Math.sin(TAU * 0.17 * t - 0.9);
    set('spine', 0.012 * br, 0.02 * sway, 0.022 * sway);
    set('chest', -0.030 * br, 0.012 * sway, 0.014 * sway);
    set('hips', 0.006 * br, 0, -0.016 * sway);
    B.hips.position.x = 0.010 * sway;
    B.hips.position.y = 0.006 * br;
    set('thighL', 0, 0, -0.02 * sway);
    set('thighR', 0, 0, -0.02 * sway);
    set('shinL', 0.01 * br, 0, 0.012 * sway);
    set('shinR', 0.01 * br, 0, 0.012 * sway);
    set('footL', -0.01 * br, 0, -0.012 * sway);
    set('footR', -0.01 * br, 0, -0.012 * sway);

    var walkPhase = st.walking ? Math.sin(t*17) : 0;
    var walkDir = st.dir || 0;
    if(st.walking){
      const step=walkPhase, back=Math.max(0,-step), fwd=Math.max(0,step);
      set('thighL',0.40*step,0,-0.02*sway);
      set('thighR',-0.40*step,0,-0.02*sway);
      set('shinL',back*0.40,0,0.012*sway);
      set('shinR',fwd*0.40,0,0.012*sway);
      set('footL',-0.18*back,0,-0.012*sway);
      set('footR',-0.18*fwd,0,-0.012*sway);
      B.hips.position.y+=0.030*Math.abs(step);
      B.hips.position.x+=0.012*Math.sin(t*8.5);
      set('hips',0.006*br,0.07*Math.sin(t*8.5),-0.016*sway);
    }
    const yaw = clamp(look.x, -1, 1) * 0.42;
    const pitch = clamp(look.y, -1, 1) * 0.24;
    set('neck', pitch * 0.35, yaw * 0.35, -0.02 * sway);
    set('head', pitch * 0.65 - 0.02 * br, yaw * 0.65, -0.030 * sway2);
    set('earL', -0.05 * br, 0.06 * yaw, 0.06 * sway2 + 0.10 * spring(tapAge, 2.6, 6));
    set('earR', -0.05 * br, 0.06 * yaw, -0.06 * sway2 - 0.10 * spring(tapAge, 2.6, 6));

    const restArmR = -0.05 + 0.03 * sway;
    const restArmL = 0.05 - 0.03 * sway;
    let armRz = restArmR, armRx = 0.02 * br, foreRz = 0.06, foreRx = 0, handRz = 0;
    let armLz = restArmL, armLx = -0.02 * br, foreLz = -0.06;
    let handRx = 0, lift = 0, liftF = 0;
    if (st.walking) { armRx += 0.42 * walkPhase; armLx -= 0.42 * walkPhase; foreRz += 0.10 * Math.max(0, walkPhase); foreLz -= 0.10 * Math.max(0, -walkPhase); }

    const W0 = 0.55, W1 = 1.15, W2 = 2.35, W3 = 2.85;
    if (waveAge < W3) {
      lift = smooth(seg(waveAge, W0, W1)) * (1 - smooth(seg(waveAge, W2, W3)));
      liftF = smooth(seg(waveAge, W0, W0 + 0.22)) * (1 - smooth(seg(waveAge, W2, W3)));
      const rockEnv = smooth(seg(waveAge, W1 - 0.05, W1 + 0.20)) * (1 - smooth(seg(waveAge, W2 - 0.20, W2)));
      const rock = Math.sin(TAU * 1.85 * (waveAge - W1)) * rockEnv;
      armRz = restArmR + (-2.26 - restArmR) * lift + 0.05 * rock * lift;
      armRx = 0.02 * br - 0.06 * lift - 0.16 * lift;
      foreRz = 0.06 + (-0.42 - 0.06) * liftF - 0.30 * rock * liftF;
      handRz = 0.22 * Math.sin(TAU * 1.85 * (waveAge - W1) - 0.55) * rockEnv;
      handRx = -0.35 * lift;
      set('chest', -0.030 * br - 0.03 * lift, 0.012 * sway, 0.014 * sway - 0.05 * lift);
      set('head', pitch * 0.65 - 0.02 * br, yaw * 0.65 + 0.10 * lift, -0.030 * sway2 + 0.12 * lift);
    }
    set('armR', armRx, 0.02 * lift, armRz);
    set('foreR', foreRx, 0, foreRz);
    set('handR', handRx, 0, handRz);
    set('armL', armLx, 0, armLz);
    set('foreL', 0, 0, foreLz);
    set('handL', 0, 0, 0);

    const sq = spring(tapAge, 2.3, 5.2);
    const sq2 = spring(tapAge, 3.6, 7.5);
    if (tapAge < 1.6) {
      const s = -0.075 * sq;
      bear.group.scale.set(1 - s * 0.55, 1 + s, 1 - s * 0.55);
      B.head.rotation.x += 0.10 * sq2;
      B.neck.rotation.x += 0.05 * sq2;
      B.earL.rotation.z += 0.22 * sq2;
      B.earR.rotation.z -= 0.22 * sq2;
      B.foreR.rotation.z += 0.20 * sq2;
      B.foreL.rotation.z -= 0.20 * sq2;
    } else if (st.walking) {
      var sq3 = 0.022 * Math.abs(walkPhase);
      bear.group.scale.set(1 + sq3 * 0.6, 1 - sq3, 1 + sq3 * 0.6);
    } else {
      bear.group.scale.set(1, 1, 1);
    }

    const bl = (st.blink != null) ? st.blink : blinkAmount(t);
    for (const e of eyes) e.group.scale.y = 1 - 0.90 * bl;

    bear.group.rotation.z = (st.tilt || 0) - (st.walking ? (walkDir || 0) * 0.10 : 0);
    var targetYaw = (st.yaw || 0) + (st.walking ? (walkDir || 0) * 0.60 : 0);
    faceYaw += (targetYaw - faceYaw) * 0.18;
    bear.group.rotation.y = faceYaw;
  }

  return { pose, blinkAmount };
}

/* ================= zaghlool 3d mascot (mount) ================= */
(function () {
 try {
  var host = document.getElementById('zaghloolFloat');
  if (!host) return;
  var cv = host.querySelector('canvas.zaghlool-character');
  if (!cv) return;

  function restoreImg() {
    // if anything goes wrong the app keeps its mascot: fall back to the cutout
    try {
      if (window.__zgFallback) return;
      window.__zgFallback = 1;
      var pk = document.querySelector('#zaghloolFloat .zg-peek');
      var im = document.createElement('img');
      im.className = 'zaghlool-character';
      im.setAttribute('data-zg-fallback','1');
      im.style.cssText = 'display:block!important;width:100%!important;height:100%!important;object-fit:contain!important;pointer-events:none!important';
      im.onerror = function(){ try { if (im.src.indexOf('zaghlool-character.png') < 0) im.src = './zaghlool-character.png'; } catch(_){} };
      im.src = (pk && pk.src) ? pk.src : './zaghlool-character.png';
      im.alt = 'زغلول';
      if (cv.parentNode) cv.parentNode.replaceChild(im, cv);
    } catch (e) { window.__zgErr = 'restore:' + (e && e.message); }
  }

  var T = window.THREE;
  if (!T) { window.__zgErr = 'no THREE'; restoreImg(); return; }

  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();restoreImg();},{once:true});
  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) { window.__zgErr = 'renderer:' + (e && e.message); restoreImg(); return; }
  renderer.outputColorSpace = T.SRGBColorSpace;

  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(30, 88 / 132, 0.1, 60);
  cam.position.set(0, 1.34, 9.90);
  cam.lookAt(0, 1.22, 0);

  scene.add(new T.HemisphereLight(0xfff1df, 0x3a3355, 0.38));
  var key = new T.DirectionalLight(0xffe7c2, 2.6); key.position.set(-2.8, 3.6, 3.4); scene.add(key);
  var fill = new T.DirectionalLight(0xcfe0ff, 0.42); fill.position.set(3.2, 1.2, 1.8); scene.add(fill);
  var rim = new T.DirectionalLight(0xd8e6ff, 1.25); rim.position.set(0.8, 3.0, -3.6); scene.add(rim);

  var bear;
  try {
    bear = createBear();
    bear.group.position.x = 0.075;
    bear.bones.head.scale.setScalar(1.09);
    scene.add(bear.group);
  } catch (e) { window.__zgErr = 'bear:' + (e && e.message); restoreImg(); return; }

  var rig = createRig(bear);



  function fit() {
    var w = cv.clientWidth || 88, h = cv.clientHeight || 132;
    var d = Math.min(2, window.devicePixelRatio || 1);
    renderer.setPixelRatio(d);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  fit();
  addEventListener('resize', fit);
  try { if (window.ResizeObserver) new ResizeObserver(fit).observe(cv); } catch (e) {}

  var now = 0, last = 0, lastDraw = 0;
  var blink = 0, blinkStart = -1, nextBlink = 1.4;
  var tapStart = -99, waveStart = -99;
  var lookX = 0, lookY = 0, tgtX = 0, tgtY = 0, lastPointer = -99, tiltNow = 0;
  var wasWave = false, staticPose = false, motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
  var prevCx = null, dirNow = 0;

  addEventListener('pointermove', function (e) {
    var r = host.getBoundingClientRect();
    if (!r.width) return;
    var cx = r.left + r.width / 2, cy = r.top + r.height * 0.34;
    tgtX = Math.max(-1, Math.min(1, (e.clientX - cx) / 220));
    tgtY = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
    lastPointer = now;
  }, { passive: true });

  cv.addEventListener('jw-mascot-reaction', function () { tapStart = now; });

  var hiddenCache = false, hiddenAt = -9;
  function isHidden(clock) {
    if (clock - hiddenAt < 0.25) return hiddenCache;
    hiddenAt = clock;
    hiddenCache = false;
    try {
      if (host.classList.contains('mascot-hidden')) { hiddenCache = true; window.__zgWhy='mascot-hidden'; return true; }
      var cs = getComputedStyle(host);
      if (cs.display === 'none' || cs.visibility === 'hidden') { hiddenCache = true; window.__zgWhy='display:'+cs.display+'/'+cs.visibility; return true; }
      if (parseFloat(cs.opacity) < 0.05) { hiddenCache = true; window.__zgWhy='opacity:'+cs.opacity; return true; }
      if (!host.getBoundingClientRect().width) { hiddenCache = true; window.__zgWhy='width0'; return true; }
    } catch (e) { window.__zgWhy='throw:'+e.message; }
    return hiddenCache;
  }


  function frame(ms) {
    requestAnimationFrame(frame);
    if (!cv.isConnected) return;
    var t = ms / 1000;
    var dt = last ? Math.min(0.06, t - last) : 0.016;
    last = t;
    if (cv.parentElement !== host && cv.parentElement && cv.parentElement.id === 'zaghloolFloat') { host=cv.parentElement; hiddenAt=-9; }
    if (isHidden(t)) { window.__zgSkip = 'hidden'; return; }
    if (motionQuery.matches) { if (!staticPose) {rig.pose(0,{blink:0});renderer.render(scene,cam);staticPose=true;window.__zgFrames=(window.__zgFrames||0)+1;} return; } staticPose=false;
    now += dt;

    var isWave = host.classList.contains('wave');
    if (isWave && !wasWave) waveStart = now;
    if (!isWave) waveStart=-99;
    wasWave = isWave;

    if (blinkStart < 0 && now >= nextBlink) { blinkStart = now; nextBlink = now + 2.1 + Math.random() * 3.6; }
    if (blinkStart >= 0) {
      var bd = now - blinkStart;
      blink = bd < 0.18 ? Math.sin(Math.PI * Math.min(1, bd / 0.18)) : 0;
      if (bd >= 0.22) { blinkStart = -1; blink = 0; }
    }

    if (now - lastPointer > 2.6) {
      tgtX = 0.30 * Math.sin(now * 0.31);
      tgtY = 0.13 * Math.sin(now * 0.21 + 1.1);
    }
    lookX += (tgtX - lookX) * Math.min(1, dt * 6);
    lookY += (tgtY - lookY) * Math.min(1, dt * 6);

    var r = host.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    if (prevCx != null && Math.abs(cx - prevCx) > 0.4) dirNow = cx > prevCx ? 1 : -1;
    prevCx = cx;
    var tgtTilt = -((cx - innerWidth / 2) / (innerWidth / 2)) * 0.07;
    tiltNow += (tgtTilt - tiltNow) * Math.min(1, dt * 5);

    window.__zgFrames = (window.__zgFrames || 0) + 1;
    if (!isWave && !host.classList.contains("jw-walking") && (now - tapStart) > 1.5 && (ms - lastDraw) < 32) return;
    lastDraw = ms;
    window.__zgFrames = (window.__zgFrames || 0) + 1;
    if (!isWave && !host.classList.contains("jw-walking") && (now - tapStart) > 1.5 && (ms - lastDraw) < 32) return;
    lastDraw = ms;
    window.__zgFrames = (window.__zgFrames || 0) + 1;
    if (!isWave && !host.classList.contains("jw-walking") && (now - tapStart) > 1.5 && (ms - lastDraw) < 32) return;
    lastDraw = ms;
    window.__zgFrames = (window.__zgFrames || 0) + 1;
    if (!isWave && !host.classList.contains("jw-walking") && (now - tapStart) > 1.5 && (ms - lastDraw) < 32) return;
    lastDraw = ms;
    window.__zgFrames = (window.__zgFrames || 0) + 1;
    if (!isWave && !host.classList.contains("jw-walking") && (now - tapStart) > 1.5 && (ms - lastDraw) < 32) return;
    lastDraw = ms;
    window.__zgFrames = (window.__zgFrames || 0) + 1;
    if (!isWave && !host.classList.contains("jw-walking") && (now - tapStart) > 1.5 && (ms - lastDraw) < 32) return;
    lastDraw = ms;
    window.__zgFrames = (window.__zgFrames || 0) + 1;
    if (!isWave && !host.classList.contains("jw-walking") && (now - tapStart) > 1.5 && (ms - lastDraw) < 32) return;
    lastDraw = ms;
    window.__zgFrames = (window.__zgFrames || 0) + 1;
    if (!isWave && !host.classList.contains("jw-walking") && (now - tapStart) > 1.5 && (ms - lastDraw) < 32) return;
    lastDraw = ms;
    window.__zgFrames = (window.__zgFrames || 0) + 1;
    if (!isWave && !host.classList.contains("jw-walking") && (now - tapStart) > 1.5 && (ms - lastDraw) < 32) return;
    lastDraw = ms;
    rig.pose(now, {
      look: { x: lookX, y: lookY },
      tapAge: now - tapStart,
      waveAge: now - waveStart < 1.43 ? (now - waveStart)*2 : 99,
      tilt: tiltNow,
      blink: blink, walking: host.classList.contains('jw-walking'), dir: dirNow
    });
    renderer.render(scene, cam);
    window.__zgFrames = (window.__zgFrames || 0) + 1;
  }
  requestAnimationFrame(frame);
  setTimeout(function(){ try{ if(!window.__zgFrames && !window.__zgFallback) restoreImg(); }catch(e){} }, 5000);
} catch (e) { window.__zgErr = 'top:' + (e && e.message) + ' | ' + String((e && e.stack) || '').split('\n')[1]; try { restoreImg(); } catch (_) {} }
})();

})();
